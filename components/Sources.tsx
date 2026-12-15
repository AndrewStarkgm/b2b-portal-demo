"use client";
import { Find, Foot, Top } from "./Shell";
export default function Sources() {
  return <><Top find={<Find />} /><main className="page">
    <h1>Источники фото</h1>
    <div className="box src">
      <p>Фотографии и исходные описания товаров взяты из открытого набора <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html" rel="noopener nofollow" target="_blank">Amazon Berkeley Objects</a>, © Amazon.com. Лицензия <a href="https://creativecommons.org/licenses/by/4.0/deed.ru" rel="noopener nofollow" target="_blank">Creative Commons «С указанием авторства» 4.0</a>.</p>
      <p>Набор подготовили Matthieu Guillaumin, Thomas Dideriksen, Kenan Deng, Himanshu Arora, Jasmine Collins и Jitendra Malik.</p>
      <p>Что мы изменили: обрезали и уменьшили снимки, на части из них убрали надписи, перевели названия. Марки, артикулы, цены и остатки в демо вымышлены.</p>
      <p>Демо не связано с Amazon и производителями этих товаров.</p>
    </div>
  </main><Foot /></>;
}
